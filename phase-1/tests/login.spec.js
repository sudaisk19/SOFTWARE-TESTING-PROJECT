const { test, expect } = require('@playwright/test');
const users = require('../fixtures/users.json');

const BASE = 'https://opensource-demo.orangehrmlive.com';

async function gotoLogin(page) {
  await page.goto(`${BASE}/web/index.php/auth/login`, { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Username').waitFor({ state: 'visible' });
}

test.describe('Login Module', () => {
  test('TC001 - Valid admin login [Positive]', async ({ page }) => {
    await gotoLogin(page);
    await page.getByPlaceholder('Username').fill(users.validAdmin.username);
    await page.getByPlaceholder('Password').fill(users.validAdmin.password);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL(/dashboard/);
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 6 })).toBeVisible();
    await expect(page.locator('.oxd-userdropdown-name')).toBeVisible();
  });

  for (const creds of users.invalidCredentials) {
    test(`TC002 - Login blocked for invalid credentials [Negative] (${creds.username}/${creds.password})`, async ({ page }) => {
      await gotoLogin(page);
      await page.getByPlaceholder('Username').fill(creds.username);
      await page.getByPlaceholder('Password').fill(creds.password);
      await page.getByRole('button', { name: 'Login' }).click();
      await expect(page.locator('.oxd-alert-content-text')).toContainText('Invalid credentials');
      await expect(page).not.toHaveURL(/\/dashboard/);
    });
  }

  test('TC003 - Login form blocks submission when both fields are empty [Negative]', async ({ page }) => {
    await gotoLogin(page);
    await page.getByRole('button', { name: 'Login' }).click();
    const required = page.getByText('Required', { exact: true });
    await expect(required.first()).toBeVisible();
    expect(await required.count()).toBeGreaterThanOrEqual(2);
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
