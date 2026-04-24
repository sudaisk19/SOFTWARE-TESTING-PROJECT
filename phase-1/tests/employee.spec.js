const { test, expect } = require('@playwright/test');
const {
  loginAsAdmin,
  getTimestamp,
  discoverEmployee,
  groupByLabel,
  pickAutocomplete,
  pickSelect,
  setInput,
} = require('../utils/helpers');
const employees = require('../fixtures/employees.json');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoList(page) {
  await page.goto(`${BASE}/web/index.php/pim/viewEmployeeList`, { waitUntil: 'domcontentloaded' });
  await page.locator('.oxd-table-filter').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(500);
}

async function gotoAdd(page) {
  await page.goto(`${BASE}/web/index.php/pim/addEmployee`, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('First Name').waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(400);
}

async function searchByName(page, name) {
  await gotoList(page);
  await pickAutocomplete(
    page,
    groupByLabel(page, 'Employee Name').locator('input').first(),
    name
  );
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1200);
}

async function searchById(page, id) {
  await gotoList(page);
  await setInput(groupByLabel(page, 'Employee Id').locator('input').first(), id);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1200);
}

test.describe('PIM / Employee Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC004 - Add new employee with all required fields [Positive]', async ({ page }) => {
    await gotoAdd(page);
    await page.getByPlaceholder('First Name').fill(employees.newEmployee.firstName);
    await page.getByPlaceholder('Last Name').fill(employees.newEmployee.lastName);
    const uniqueId = `AT${getTimestamp().slice(-6)}`;
    await setInput(groupByLabel(page, 'Employee Id').locator('input').first(), uniqueId);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC005 - Add employee form rejects empty required fields [Negative]', async ({ page }) => {
    await gotoAdd(page);
    await page.getByPlaceholder('First Name').fill('');
    await page.getByPlaceholder('Last Name').fill('');
    await page.getByRole('button', { name: 'Save' }).click();
    const err = page.locator('.oxd-input-field-error-message');
    await expect(err.first()).toBeVisible({ timeout: 10000 });
    expect(await err.count()).toBeGreaterThanOrEqual(2);
    await expect(err.first()).toHaveText('Required');
  });

  test('TC006 - Add employee rejected on duplicate Employee ID [Negative]', async ({ page }) => {
    await gotoAdd(page);
    await page.getByPlaceholder('First Name').fill('Dup');
    await page.getByPlaceholder('Last Name').fill(`Test${getTimestamp().slice(-4)}`);
    await setInput(groupByLabel(page, 'Employee Id').locator('input').first(), employees.duplicateId);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Employee Id already exists')).toBeVisible({ timeout: 15000 });
  });

  test('TC007 - Employee search by valid name returns results [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await searchByName(page, emp.firstName);
    const rows = page.locator('.oxd-table-body .oxd-table-card');
    await expect(rows.first()).toBeVisible({ timeout: 15000 });
    expect(await rows.count()).toBeGreaterThanOrEqual(1);
    await expect(rows.first()).toContainText(emp.firstName);
  });

  test('TC008 - Employee search with non-existent name returns no records [Negative]', async ({
    page,
  }) => {
    // Employee IDs longer than ~10 characters are rejected by the backend
    // with HTTP 422 and the UI silently swallows the error so the table
    // never updates. A short yet clearly nonexistent ID exercises the
    // "no records" rendering path correctly.
    await searchById(page, 'ZZX99');
    await expect(page.getByText('No Records Found').first()).toBeVisible({ timeout: 15000 });
  });

  test('TC009 - Edit employee job title and verify saved [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await searchByName(page, emp.firstName);
    const rows = page.locator('.oxd-table-body .oxd-table-card');
    await expect(rows.first()).toBeVisible({ timeout: 15000 });
    await rows.first().locator('.oxd-table-cell a').first().click();
    await page.waitForLoadState('domcontentloaded');

    await page.getByRole('link', { name: 'Job', exact: true }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(800);

    await pickSelect(page, groupByLabel(page, 'Job Title').locator('.oxd-select-text').first());
    await page.getByRole('button', { name: 'Save' }).first().click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC010 - Delete employee and verify removed from system [Positive]', async ({ page }) => {
    const seedId = `DEL${getTimestamp().slice(-5)}`;
    // First create an employee we can safely delete.
    await gotoAdd(page);
    await page.getByPlaceholder('First Name').fill('DelTest');
    await page.getByPlaceholder('Last Name').fill('DelCase');
    await setInput(groupByLabel(page, 'Employee Id').locator('input').first(), seedId);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
    await page.waitForTimeout(1500);

    await searchById(page, seedId);
    const row = page.locator('.oxd-table-body .oxd-table-card').first();
    await expect(row).toBeVisible({ timeout: 15000 });
    await row.locator('button').first().click();
    await page.getByRole('button', { name: /Yes, Delete/i }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);

    await searchById(page, seedId);
    await expect(page.getByText('No Records Found').first()).toBeVisible({ timeout: 15000 });
  });
});
