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
const users = require('../fixtures/users.json');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoAdd(page) {
  await page.goto(`${BASE}/web/index.php/admin/saveSystemUser`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Add User' }).waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(400);
}

async function gotoList(page) {
  await page.goto(`${BASE}/web/index.php/admin/viewSystemUsers`, { waitUntil: 'domcontentloaded' });
  await page
    .getByRole('heading', { name: 'System Users' })
    .first()
    .waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForTimeout(800);
}

async function fillUserForm(page, user, employeeName) {
  await gotoAdd(page);
  await pickSelect(page, groupByLabel(page, 'User Role').locator('.oxd-select-text').first(), user.role);
  await pickAutocomplete(
    page,
    groupByLabel(page, 'Employee Name').locator('input').first(),
    employeeName
  );
  await pickSelect(page, groupByLabel(page, 'Status').locator('.oxd-select-text').first(), user.status);
  await setInput(groupByLabel(page, 'Username').locator('input').first(), user.username);
  await setInput(groupByLabel(page, 'Password').locator('input[type="password"]').first(), user.password);
  await setInput(
    groupByLabel(page, 'Confirm Password').locator('input[type="password"]').first(),
    user.confirmPassword
  );
}

async function searchByUsername(page, username) {
  await gotoList(page);
  await setInput(groupByLabel(page, 'Username').locator('input').first(), username);
  await page.getByRole('button', { name: 'Search' }).click();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForTimeout(1200);
}

test.describe('Admin / User Management Module', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('TC017 - Add system user with ESS role and valid data [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    const suffix = getTimestamp().slice(-6);
    const user = { ...users.newSystemUser, username: `${users.newSystemUser.username}_${suffix}` };
    await fillUserForm(page, user, emp.firstName);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
  });

  test('TC018 - Add user rejected for duplicate username [Negative]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    await fillUserForm(
      page,
      { ...users.newSystemUser, username: users.duplicateUsername },
      emp.firstName
    );
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Already exists').first()).toBeVisible({ timeout: 15000 });
  });

  test('TC019 - Add user form rejects all empty fields [Negative]', async ({ page }) => {
    await gotoAdd(page);
    await page.getByRole('button', { name: 'Save' }).click();
    const errs = page.locator('.oxd-input-field-error-message');
    await expect(errs.first()).toBeVisible({ timeout: 10000 });
    expect(await errs.count()).toBeGreaterThanOrEqual(4);
    await expect(errs.first()).toHaveText('Required');
  });

  test('TC020 - Edit user status from Enabled to Disabled [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    const suffix = getTimestamp().slice(-6);
    const user = {
      ...users.newSystemUser,
      username: `${users.newSystemUser.username}_edit_${suffix}`,
    };
    await fillUserForm(page, user, emp.firstName);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
    await page.waitForTimeout(1500);

    await searchByUsername(page, user.username);
    const row = page.locator('.oxd-table-body .oxd-table-card').first();
    await expect(row).toBeVisible({ timeout: 15000 });
    await row.locator('button').nth(1).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(600);

    await pickSelect(
      page,
      groupByLabel(page, 'Status').locator('.oxd-select-text').first(),
      'Disabled'
    );
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 15000 });
  });

  test('TC021 - Delete system user and confirm full removal [Positive]', async ({ page }) => {
    const emp = await discoverEmployee(page, 'a');
    const suffix = getTimestamp().slice(-6);
    const user = {
      ...users.newSystemUser,
      username: `${users.newSystemUser.username}_del_${suffix}`,
    };
    await fillUserForm(page, user, emp.firstName);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('.oxd-toast')).toContainText(/Success/i, { timeout: 20000 });
    await page.waitForTimeout(1500);

    await searchByUsername(page, user.username);
    const row = page.locator('.oxd-table-body .oxd-table-card').first();
    await expect(row).toBeVisible({ timeout: 15000 });
    await row.locator('button').first().click();
    await page.getByRole('button', { name: /Yes, Delete/i }).click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);

    await searchByUsername(page, user.username);
    await expect(page.getByText('No Records Found').first()).toBeVisible({ timeout: 15000 });
  });
});
